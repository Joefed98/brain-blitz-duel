/**
 * Curling round plumbing. The phone sends the seed it played, its throws and sweep strokes with the sim tick each
 * applied on, the tick it reached and the score it believes it earned; the server replays with the STORED seed
 * (sportsKit.replaySportsRun), validates every payload against the game's declared ranges, and keeps its own score.
 */
import {
  curlingCheckpoint,
  curlingGameFor,
  curlingStdParts,
  curlShotTeam,
  curlTakeouts,
  curlHouseStones,
  curlStoneMax,
  CURLING_REV_V1,
  CURLING_RUN_TICKS,
  CURL6_RUN_TICKS,
  CURL7_RUN_TICKS,
  TEAM_MINE,
  type CurlingState,
} from "@/lib/arcade/curling";
import { decodeSportsRun, encodeSportsRun, replaySportsRun, type SportsResult, type SportsRun } from "@/lib/arcade/sportsKit";

export const encodeCurlingRun = (run: SportsRun): string => encodeSportsRun(run);
export const decodeCurlingRun = (raw: string): SportsRun => decodeSportsRun(raw, CURL7_RUN_TICKS);

export interface CurlingResult extends SportsResult<CurlingState> {
  thrown: number;
  /** Stones that came to rest on the button / in the 4-foot when thrown. */
  onButton: number;
  inFourFoot: number;
  /** The opponent's stones out of the house at the end, of how many. */
  takeouts: number;
  opponents: number;
  holding: boolean;
  /** curlRev 4: stones that scored (nearer the button than every red in the house when they came to rest). */
  counted: number;
  /** curlRev 5: the red team's stones thrown between yours (0 on older revisions). */
  redsThrown: number;
  /** curlRev 6: your stones in the house nearer the button than every red at the end. */
  house: number;
  /** Every part at its maximum (200). */
  perfect: boolean;
}

/**
 * The single place a Curling score is worked out, on the stored curlRev (1: every stone from the centre line, sweeping
 * runs further and curls less; 2: the start along the hog line and side brushing; 3: the gentler weight line; 4: three
 * reds and curling's count; 5: sweep taps and the red team's throws between yours; 6: the best six deliveries and the
 * final house, on the player's own clock; 7: the same, thrown in one delivery; 8: four
 * stones, every one counting, on 70 s). A round with no stamp is curlRev 1.
 */
/** The server's replay of a run on a stored curlRev and level (the puzzle's `level`, puzzleLevel; none: Normal). */
export function replayCurlingRun(seed: number, raw: string, rev?: number | null, level?: unknown): CurlingResult {
  const run = replaySportsRun("curling", curlingGameFor(rev ?? CURLING_REV_V1, level), curlingCheckpoint, seed, raw);
  const s = run.state;
  const parts = curlingStdParts(s) ?? [];
  return {
    ...run,
    thrown: s.thrown,
    onButton: s.pts.filter((p) => p === curlStoneMax(s.rev)).length,
    inFourFoot: s.four.reduce((a, p) => a + p, 0),
    takeouts: curlTakeouts(s),
    opponents: s.theirs,
    holding: s.acted === 1 && curlShotTeam(s) === TEAM_MINE,
    counted: s.pts.filter((p) => p > 0).length,
    house: curlHouseStones(s).length,
    redsThrown: s.redNext ?? 0,
    perfect: parts.length > 0 && parts.every((p) => p.points === p.max),
  };
}

export { CURLING_RUN_TICKS };
