/**
 * One sheet of ice for Curl Champ live. Every tick of it is solo Curl Champ's own curlRev 7 step (src/lib/arcade/curling.ts):
 * the push-off, the slide out, the curl, the brushing, the knocks, the hog line and the boards. What solo adds round it (its
 * reds, its clock, its eight stones and its points) is held at nothing, so a sheet only ever carries stones.
 */
import {
  CU, CURL7_SLIDE_TICKS, CURL9_SLIDE_TICKS, CURL9_TRAVEL_CAP, CURL_AIM, curlDist, curlFrost, curlingGameFor, CURLING_INPUT_RANGES_V7, CURLING_INPUT_RANGES_V9, curlInHouse, CURL_TRAVEL_CAP, isCurlLevel, TEAM_MINE, type CurlingState,
} from "@/lib/arcade/curling";
import type { ArcadeInputEvent, InputRange } from "@/lib/arcade/engine";

/** The solo rules this match is made of, whatever solo Curl Champ plays by now: another rev of them is another curlChampLiveRev. */
export const CURL_SHEET_REV = 7;
const solo = curlingGameFor(CURL_SHEET_REV);

/** Clear ice. */
export const clearSheet = (seed: number): CurlingState => ({
  tick: 0, rev: CURL_SHEET_REV, seed, phase: CURL_AIM, x: [], y: [], vx: [], vy: [], team: [], live: [], curl: [], theirs: 0, thrown: 0, active: -1, travelTicks: 0, sweep: 0, bend: 0, pts: [], four: [],
  acted: 0, over: 0, hits: 0, hitTick: 0, restTick: 0, sweeps: 0, redPlan: [], wait: [], redNext: 0, redShow: 0, gain: 0, gainV: 0, clock: 0, late: 0,
  push: 0, pushX: 0, pushV: 0, swing: 0, held: null, slide: 0, slideFrom: 0, out: 0,
});

export const stepSheet = (s: CurlingState, input: ArcadeInputEvent | null): CurlingState => solo.step({ ...s, thrown: 0, pts: [], four: [], clock: 0, late: 0 }, input);

/**
 * One sheet of ice under one of solo's revs: what a live rev is made of. curlchamp@1 plays curlRev 7 (everything above) and
 * curlchamp@2 curlRev 9, whose stone slides out for longer, is swept by holding, and crosses frost.
 */
export interface CurlIce {
  /** The longest from the finger lifting to everything at rest. */
  slideTicks: number;
  travelCap: number;
  ranges: readonly InputRange[];
  /** Clear ice for the end (or the extra stones) numbered `end`. */
  clear: (seed: number, level: unknown, end: number) => CurlingState;
  step: (s: CurlingState, input: ArcadeInputEvent | null) => CurlingState;
  /** The ice as it lies for a player's `nth` stone of it (from 0). */
  lay: (s: CurlingState, seed: number, end: number, nth: number) => CurlingState;
}
export const CURL_ICE_V7: CurlIce = {
  slideTicks: CURL7_SLIDE_TICKS,
  travelCap: CURL_TRAVEL_CAP,
  ranges: CURLING_INPUT_RANGES_V7,
  clear: (seed, _level, end) => clearSheet(seed + end),
  step: stepSheet,
  lay: (s) => s,
};

/** The sheet of the first stones, which no end is numbered as. */
export const CURL_OPENER_END = 90;
const solo9 = curlingGameFor(9);
/**
 * curlRev 9's ice. **The frost is the same for both players** (Joe, 1 Jan 2027): an end's bands come from the match's seed and
 * the end's number, and are laid by how many stones the thrower has thrown in it, so their first stone and yours cross the
 * same ones, and so on. A stone lost to the clock counts, so a missed turn never puts the two out of step.
 */
export const CURL_ICE_V9: CurlIce = {
  slideTicks: CURL9_SLIDE_TICKS,
  travelCap: CURL9_TRAVEL_CAP,
  ranges: CURLING_INPUT_RANGES_V9,
  clear: (seed, level, end) => CURL_ICE_V9.lay({ ...clearSheet(seed), rev: 9, ...(isCurlLevel(level) ? { lvl: level } : {}) }, seed, end, 0),
  step: (s, input) => solo9.step({ ...s, thrown: 0, pts: [], four: [], clock: 0, late: 0 }, input),
  lay: (s, seed, end, nth) => {
    const way = curlFrost((seed + Math.imul(end + 1, 0x9e3779b1)) | 0, s.lvl)[nth]!;
    // By the stone's place on the sheet, which is how the sim looks it up; only the next one is ever thrown on it.
    return { ...s, frost: Array.from({ length: s.x.length + 1 }, () => way) };
  },
};

/** Nothing is moving and no stone is in anyone's hands on its way: the next may be thrown. */
export const sheetAtRest = (s: CurlingState): boolean => s.phase === CURL_AIM;

/** The hero back in his place with the stone, a push cut short by the clock. */
export const handsOff = (s: CurlingState): CurlingState => ({ ...s, push: 0, pushX: 0, pushV: 0, swing: 0, out: 0 });

/** What decides play on it, for the checkpoints. */
export const sheetSums = (s: CurlingState): number[] => [
  s.phase, s.active, s.travelTicks, s.sweep, s.push ?? 0, s.pushV ?? 0, s.slide ?? 0, s.slideFrom ?? 0, s.out ?? 0, ...(s.held ?? []), ...s.x, ...s.y, ...s.vx, ...s.vy, ...s.live, ...s.curl,
];

/**
 * Curling's count: only the side with the stone nearest the centre scores, one for each of its stones in the house nearer than
 * the other side's nearest. No stone in the house, or the two nearest exactly level: nobody scores. `owner`: whose each stone is.
 */
export function curlCount(s: Pick<CurlingState, "x" | "y" | "live">, owner: readonly number[]): { points: [number, number]; counting: number[] } {
  const far = owner.map((_, i) => (s.live[i] && curlInHouse(s.x[i]!, s.y[i]!) ? curlDist(s.x[i]!, s.y[i]!) : Infinity));
  const nearest = [0, 1].map((seat) => Math.min(Infinity, ...far.filter((_, i) => owner[i] === seat))) as [number, number];
  if (nearest[0] === nearest[1]) return { points: [0, 0], counting: [] };
  const seat = nearest[0] < nearest[1] ? 0 : 1;
  const counting = far.flatMap((d, i) => (owner[i] === seat && d < nearest[1 - seat]! ? [i] : []));
  return { points: seat === 0 ? [counting.length, 0] : [0, counting.length], counting };
}

/** An extra stone where it stopped, once it is lifted for the other player's. */
export interface CurlMark {
  seat: number;
  x: number;
  y: number;
}
/** The extra stones: whose is nearest the centre, in the house or not; null with none in play, or exactly level. */
export function curlNearest(s: Pick<CurlingState, "x" | "y" | "live">, owner: readonly number[], mark: CurlMark | null): number | null {
  const far = [0, 1].map((seat) => Math.min(mark?.seat === seat ? curlDist(mark.x, mark.y) : Infinity, ...owner.flatMap((o, i) => (o === seat && s.live[i] ? [curlDist(s.x[i]!, s.y[i]!)] : []))));
  return far[0] === far[1] ? null : far[0]! < far[1]! ? 0 : 1;
}

/** The same sheet with some stones only, for drawing. */
export const stonesOf = (sheets: readonly CurlingState[]): Pick<CurlingState, "x" | "y" | "vx" | "vy" | "live" | "curl" | "team"> => {
  const all = <K extends "x" | "y" | "vx" | "vy" | "live" | "curl">(k: K): number[] => sheets.flatMap((s) => s[k]);
  return { x: all("x"), y: all("y"), vx: all("vx"), vy: all("vy"), live: all("live"), curl: all("curl"), team: sheets.flatMap((s) => s.x.map(() => TEAM_MINE)) };
};
export const sheetCm = (units: number): number => units / CU;
