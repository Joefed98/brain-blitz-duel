/**
 * The sim behind a dealt arcade puzzle, for the server-cost tool (cases.ts): the replay steppers' own source where
 * there is one, else the game the server's grade replays (grade.ts) for the eight types the steppers leave out.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ArcadeGame } from "../../src/lib/arcade/engine";
import { chargebankGameOf } from "../../src/lib/arcade/chargebank2";
import { circuitGameFor } from "../../src/lib/arcade/circuit";
import { divideGameFor } from "../../src/lib/arcade/divide";
import { hitmeGameFor } from "../../src/lib/arcade/hitme";
import { rounderGameFor } from "../../src/lib/arcade/allrounder";
import { oneboltGameFor } from "../../src/lib/arcade/onebolt";
import { downhillGameFor } from "../../src/lib/arcade/downhill";
import { goldrush2GameFor } from "../../src/lib/arcade/goldrush2";
import { landingGameFor } from "../../src/lib/arcade/landing";
import { slipstreamGameFor } from "../../src/lib/arcade/slipstream";
import { stampedeGameFor } from "../../src/lib/arcade/stampede";
import { touchdownGameFor } from "../../src/lib/arcade/touchdown";
import { pastGameFor } from "../../src/lib/arcade/pastlives";
import { senderGameFor } from "../../src/lib/arcade/sender";
import { swallowGameFor } from "../../src/lib/arcade/swallow";
import { flailAnyGameFor } from "../../src/lib/arcade/flailGame";
import type { PuzzleData } from "../../src/lib/duel/types";
import { puzzleLevel } from "../../src/lib/levels/levels";
import { followSourceFor } from "../../src/lib/replay/steppers";

const OTHERS: Record<string, (p: any) => ArcadeGame<any, any>> = {
  chargebank: (p) => chargebankGameOf(puzzleLevel(p), p.bankRev),
  circuit: (p) => circuitGameFor(puzzleLevel(p), p.circuitRev),
  divide: (p) => divideGameFor(puzzleLevel(p), p.divideRev),
  onebolt: (p) => oneboltGameFor(puzzleLevel(p), p.boltRev),
  hitme: (p) => hitmeGameFor(puzzleLevel(p), p.hitRev),
  allrounder: (p) => rounderGameFor(puzzleLevel(p)),
  downhill: (p) => downhillGameFor(p.level ?? null, p.downhillRev, p.parAt),
  slipstream: (p) => slipstreamGameFor(p.level ?? null, p.slipstreamRev),
  stampede: (p) => stampedeGameFor(p.level ?? null, p.stampedeRev),
  goldrush: (p) => goldrush2GameFor(p.level ?? null, p.goldrushRev),
  touchdown: (p) => touchdownGameFor(p.level ?? null, p.touchdownRev),
  pastlives: (p) => pastGameFor(p.level ?? null, p.pastRev),
  sender: (p) => senderGameFor(p.level ?? null, p.senderRev),
  swallow: (p) => swallowGameFor(p.level ?? null),
  flail: (p) => flailAnyGameFor(p.level ?? null, p.flailRev),
  landing: (p) => landingGameFor(puzzleLevel(p), p.arrivals, p.landingRev),
};

export function simFor(puzzle: PuzzleData): { game: ArcadeGame<any, any>; taps: boolean } | null {
  // Marble Run is a Logic puzzle since btRev 11: it has no sim to step (its stepper serves the older arcade rounds).
  if (puzzle.type === "balltrack") return null;
  const other = OTHERS[puzzle.type];
  return other ? { game: other(puzzle), taps: false } : followSourceFor(puzzle);
}
