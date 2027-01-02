/** A racer's run as the ordinary answer its solo game's phone would have sent: the app grades it, the reveal shows it and a replay plays it as any other. Not for the Worker. */
import { DH_CHECKPOINT_INTERVAL, downhillCheckpoint } from "@/lib/arcade/downhill";
import { HK_CHECKPOINT_INTERVAL, hoverSkimCheckpoint } from "@/lib/arcade/hoverSkim";
import { ORBIT_CHECKPOINT_INTERVAL, orbitCheckpoint } from "@/lib/arcade/orbit";
import { RACING_CHECKPOINT_INTERVAL, racingCheckpoint } from "@/lib/arcade/racing";
import { NINJA_CHECKPOINT_INTERVAL, moonCheckpoint } from "@/lib/arcade/ricochetNinja";
import { SS_CHECKPOINT_INTERVAL, slipstreamCheckpoint } from "@/lib/arcade/slipstream";
import { SVR_CHECKPOINT_INTERVAL, svrCheckpoint } from "@/lib/arcade/swerveRace";
import { VR_CHECKPOINT_INTERVAL, vrCheckpoint } from "@/lib/arcade/vertigoRoll";
import { encodeDownhillRun } from "@/lib/duel/downhill";
import { encodeHoverSkimRun } from "@/lib/duel/hoverSkim";
import { encodeOrbitRun } from "@/lib/duel/orbit";
import { encodeRacingRun } from "@/lib/duel/racing";
import { encodeMoonRun } from "@/lib/duel/ricochet";
import { encodeSlipstreamRun } from "@/lib/duel/slipstream";
import { encodeSwerveRaceRun } from "@/lib/duel/swerveRace";
import type { PuzzleData } from "@/lib/duel/types";
import { encodeVertigoRun } from "@/lib/duel/vertigo";
import { puzzleLevel } from "@/lib/levels/levels";
import { makeStepper } from "@/lib/replay/steppers";
import type { CrowdMove } from "../../crowd/game";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { raceRun, type RaceLane } from "./field";
import type { RaceSolo } from "./solo";

interface Sheet {
  every: number;
  checkpoint: (state: never) => object;
  encode: (run: never) => string;
}
/** How each game's phone writes its run down, by puzzle type. */
const SHEETS: Readonly<Record<string, Sheet>> = {
  hover: { every: HK_CHECKPOINT_INTERVAL, checkpoint: hoverSkimCheckpoint, encode: encodeHoverSkimRun },
  downhill: { every: DH_CHECKPOINT_INTERVAL, checkpoint: downhillCheckpoint, encode: encodeDownhillRun },
  vertigo: { every: VR_CHECKPOINT_INTERVAL, checkpoint: vrCheckpoint, encode: encodeVertigoRun },
  swerve: { every: SVR_CHECKPOINT_INTERVAL, checkpoint: svrCheckpoint, encode: encodeSwerveRaceRun },
  slipstream: { every: SS_CHECKPOINT_INTERVAL, checkpoint: slipstreamCheckpoint, encode: encodeSlipstreamRun },
  racing: { every: RACING_CHECKPOINT_INTERVAL, checkpoint: racingCheckpoint, encode: encodeRacingRun },
  ricochet: { every: NINJA_CHECKPOINT_INTERVAL, checkpoint: moonCheckpoint, encode: encodeMoonRun },
  orbit: { every: ORBIT_CHECKPOINT_INTERVAL, checkpoint: orbitCheckpoint, encode: encodeOrbitRun },
};

/** One seat's answer to `puzzle` (the puzzle as it was dealt), and its lane at the end. Null for a seat that never came. */
export function raceAnswer(solo: RaceSolo, puzzle: PuzzleData, record: { moves: readonly CrowdMove[]; logs: readonly (readonly ArcadeInputEvent[])[] }, seat: number, endTick: number): { answer: string; lane: RaceLane } | null {
  const sheet = SHEETS[solo.type];
  const dealt = solo.deal(puzzle);
  if (!sheet || !dealt) return null;
  const checkpoints: object[] = [];
  const run = raceRun(solo, { ...dealt, level: puzzleLevel(puzzle) }, record.moves, record.logs[seat] ?? [], seat, endTick, (state) => {
    if (state.tick > 0 && state.tick % sheet.every === 0) checkpoints.push(sheet.checkpoint(state as never));
  });
  if (!run) return null;
  const claimedScore = makeStepper(puzzle, "")!.score(run.state);
  return { lane: run.lane, answer: sheet.encode({ seed: dealt.seed, claimedScore, events: run.events, endTick: run.endTick, checkpoints } as never) };
}
