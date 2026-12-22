/**
 * The one door from gradeAnswer to the agreed games' graders (22 Dec 2026): a puzzle on its game's agreed stamp is
 * graded here end to end; every other puzzle gets null and goes on exactly as before. Imported by name, server only.
 */
import type { Graded } from "../grade";
import type { PuzzleData } from "../types";
import { usesCodebreakerAgreed } from "./codebreaker";
import { gradeCodebreakerAgreed } from "./codebreaker.server";
import { usesBallTrackAgreed } from "./ballTrack";
import { gradeBallTrackAgreed } from "./ballTrack.server";
import { usesFloodAgreed } from "./flood";
import { gradeFloodAgreed } from "./flood.server";
import { usesLooplineAgreed } from "./loopline";
import { gradeLooplineAgreed } from "./loopline.server";
import { usesPotionsAgreed } from "./potions";
import { gradePotionsAgreed } from "./potions.server";
import { usesQueensAgreed } from "./queens";
import { usesRoundTripAgreed } from "./roundTrip";
import { gradeRoundTripAgreed } from "./roundTrip.server";
import { gradeQueensAgreed } from "./queens.server";
import { usesRegionsAgreed } from "./regions";
import { gradeRegionsAgreed } from "./regions.server";
import { usesTowerAgreed } from "./tower";
import { gradeTowerAgreed } from "./tower.server";
import { agreedRun, type AgreedRun } from "./shell.server";

type Grader = (run: AgreedRun<never>) => Graded;

function graderOf(puzzle: PuzzleData): Grader | null {
  if (usesQueensAgreed(puzzle)) return gradeQueensAgreed as Grader;
  if (usesCodebreakerAgreed(puzzle)) return gradeCodebreakerAgreed as Grader;
  if (usesTowerAgreed(puzzle)) return gradeTowerAgreed as Grader;
  if (usesRegionsAgreed(puzzle)) return gradeRegionsAgreed as Grader;
  if (usesLooplineAgreed(puzzle)) return gradeLooplineAgreed as Grader;
  if (usesPotionsAgreed(puzzle)) return gradePotionsAgreed as Grader;
  if (usesFloodAgreed(puzzle)) return gradeFloodAgreed as Grader;
  if (usesBallTrackAgreed(puzzle)) return gradeBallTrackAgreed as Grader;
  return null;
}

export function gradeAgreed(
  puzzle: PuzzleData,
  parts: () => { body: string; timeline: string | null },
  msRemaining: number,
  receivedMsRemaining?: number,
): Graded | null {
  if (usesRoundTripAgreed(puzzle) && puzzle.type === "roundtrip") return gradeRoundTripAgreed(puzzle, parts().body, receivedMsRemaining);
  const grader = graderOf(puzzle);
  return grader ? grader(agreedRun(puzzle, parts(), msRemaining, receivedMsRemaining) as AgreedRun<never>) : null;
}
