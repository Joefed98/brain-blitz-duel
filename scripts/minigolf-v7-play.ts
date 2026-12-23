/**
 * Crazy Golf golfRev 7's proof runs (23 Dec 2026): golfRev 6's proved routes (scripts/fixtures/minigolf-holes-witness-v6.json)
 * played on golfRev 7, each stroke let go MG7_STRIKE_TICKS before the tick it was proved to strike on, and never sooner than
 * a person's pause after the ball stops. On a windmill hole the strike waits for the sails as proved (whole turns).
 */
import { readFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { minigolfCheckpoint, minigolfGameFor, MG7_STRIKE_TICKS, MG_AIM, MG_HOLE_PAUSE, MINIGOLF_REV_CLUB, type MgLevel, type MinigolfState } from "../src/lib/arcade/minigolf";
import { SPORTS_CHECKPOINT_INTERVAL, encodeSportsRun, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import type { MinigolfPuzzleData } from "../src/lib/duel/types";
import { millPeriodFor, PROOF_TICK, witnessKey, type WitnessFile } from "./minigolf-holes-bank";
import { HUMAN_PAUSE, WITNESS_FILE_V6 } from "./minigolf-holes-bank-v6";
import { hasMill } from "./minigolf-pars-v7";

export const witnessV7 = (): WitnessFile => JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")) as WitnessFile;

export interface PlayedV7 {
  events: ArcadeInputEvent[];
  state: MinigolfState;
  checkpoints: SportsCheckpoint[];
  holeTicks: number[];
}

export function playCourseV7(holes: readonly number[], pars: readonly number[], level: MgLevel, w: WitnessFile, each?: (s: MinigolfState) => void): PlayedV7 {
  const game = minigolfGameFor(pars, MINIGOLF_REV_CLUB, { holes, level });
  const P = millPeriodFor(level);
  const soonest = HUMAN_PAUSE + MG7_STRIKE_TICKS;
  let s = game.init(1);
  const events: ArcadeInputEvent[] = [];
  const byTick = new Map<number, ArcadeInputEvent>();
  const checkpoints: SportsCheckpoint[] = [];
  const holeTicks: number[] = [];
  let hole = -1;
  let next = 0;
  let strike = -1;
  let from = 0;
  while (!game.isOver(s)) {
    if (s.hole !== hole) {
      if (hole >= 0) holeTicks.push(s.tick - from);
      from = s.tick;
      hole = s.hole;
      next = 0;
      strike = -1;
    }
    const t = s.tick + 1;
    const wit = w[witnessKey(holes[s.hole]!, level)];
    if (s.phase === MG_AIM && wit && next < wit.shots.length) {
      const [k, a, b, c, wait] = wit.shots[next]!;
      if (strike < 0) {
        const mill = (s.course[s.hole]!.windmills?.length ?? 0) > 0;
        if (next === 0) {
          const st = t + soonest;
          strike = (mill ? st + ((((PROOF_TICK - st) % P) + P) % P) : st) + wait;
        } else strike = t + wait + (mill ? Math.ceil(Math.max(0, soonest - wait) / P) * P : Math.max(0, soonest - wait));
      }
      if (t >= strike - MG7_STRIKE_TICKS) {
        recordInput(events, { t, k, a, b, c, d: 0 }, game.inputRanges);
        byTick.set(t, events[events.length - 1]!);
        next++;
        strike = -1;
      }
    }
    s = game.step(s, byTick.get(t) ?? null);
    each?.(s);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(minigolfCheckpoint(s));
  }
  holeTicks.push(s.tick - from);
  return { events, state: s, checkpoints, holeTicks };
}

/** A course's proved run as the phone sends it. */
export function rawV7(p: MinigolfPuzzleData, level: MgLevel, w: WitnessFile): { raw: string; played: PlayedV7 } {
  const played = playCourseV7(p.holes!, p.pars!, level, w);
  const g = minigolfGameFor(p.pars, MINIGOLF_REV_CLUB, { holes: p.holes!, level });
  return { played, raw: encodeSportsRun({ seed: p.seed, claimedScore: g.score(played.state), events: played.events, endTick: played.state.tick, checkpoints: played.checkpoints }) };
}

/** A hole's worst time in any course at a person's pace (ticks, the pause before the next tee included). */
export function witnessTicksV7(w: WitnessFile, id: number, level: MgLevel): number {
  const wit = w[witnessKey(id, level)]!;
  const P = hasMill(id, level) ? millPeriodFor(level) : 1;
  const soonest = HUMAN_PAUSE + MG7_STRIKE_TICKS;
  const later = wit.shots.slice(1).reduce((a, s) => a + Math.ceil(Math.max(0, soonest - s[4]) / P) * P, 0);
  return wit.holed - PROOF_TICK + 1 + soonest + later + (P - 1) + MG_HOLE_PAUSE;
}
