/** Colour Flood's deal and grade on floodRev 4 (agreed/flood.ts), server only. */
import { FLOOD_BLOCKED } from "../flood";
import type { Graded } from "../grade";
import { seededRng } from "../seededRng";
import { parPoints, speedPoints } from "../standard/shape";
import { levelPaceLive } from "../levelPace";
import type { FloodPuzzleData } from "../types";
import { FLOOD_AGREED, FLOOD_PLAN, FLOOD_REV_AGREED, FLOOD_REV_PLAN, decodeFloodFronts, floodFrontsPlayed, floodPointsOf, usesFloodPlan, type FloodAgreedLevel } from "./flood";
import { FLOOD_BANK } from "./floodBank.data";
import { FLOOD_PLAN_BANK } from "./floodPlanBank.data";
import { FLOOD_FRONT_STEP } from "./floodFronts";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";

/** A board of the level's bank with its colours dealt afresh and turned half round or not, all from the seed. */
export function dealFloodAgreed(seed: number, level: FloodAgreedLevel = "normal"): FloodPuzzleData {
  const rng = seededRng(seed);
  const L = FLOOD_AGREED.levels[level];
  const { cols } = FLOOD_AGREED;
  // floodRev 5 (2 Jan 2027): the boards where taking the most each time goes wrong, and fewer spare moves.
  const plan = levelPaceLive();
  const spare = plan ? FLOOD_PLAN.spare[level] : FLOOD_AGREED.spare;
  const [paint = "", route = ""] = rng.pick((plan ? FLOOD_PLAN_BANK : FLOOD_BANK)[level]).split("|");
  const inks = rng.shuffle(Array.from({ length: L.colours }, (_, i) => i));
  // Turned half round, the two corners change places.
  const turned = rng.below(2) === 1;
  const cells = [...paint].map((ch) => (ch === "#" ? FLOOD_BLOCKED : inks[Number(ch)]!));
  const solution = decodeFloodFronts(route).map((m) => {
    const front = m >= FLOOD_FRONT_STEP ? 1 : 0;
    return (turned ? 1 - front : front) * FLOOD_FRONT_STEP + inks[m % FLOOD_FRONT_STEP]!;
  });
  const grid = turned ? cells.reverse() : cells;
  const data: FloodPuzzleData = {
    type: "flood",
    grid,
    par: solution.length,
    solution,
    floodRev: plan ? FLOOD_REV_PLAN : FLOOD_REV_AGREED,
    fronts: { lock: L.lock, match: L.match },
    depthRev: 4,
    floodWideRev: 1,
    floodDeadlineRev: 1,
    moveLimit: solution.length + spare,
    moveSpare: spare,
    cols,
    colours: L.colours,
    timeLimitMs: L.timeLimitMs,
    levelFullByS: L.fullByS,
  };
  // Once joined there is one row, so the route's later moves are all its own.
  let joined = false;
  data.solution = solution.map((m, i) => {
    const move = joined ? m % FLOOD_FRONT_STEP : m;
    joined ||= floodFrontsPlayed(data, solution.slice(0, i + 1)).board.joined;
    return move;
  });
  return data;
}

export function gradeFloodAgreed(run: AgreedRun<FloodPuzzleData>): Graded {
  const { puzzle: p, body, drafts, limitMs } = run;
  const r = floodFrontsPlayed(p, decodeFloodFronts(body));
  const counts = { correctCount: r.held, errors: null, facts: { moves: r.moves, par: p.par, region: r.held, useful: r.useful, joined: r.board.joined, outOfMoves: r.outOfMoves } };
  if (r.solved) {
    const points = floodPointsOf(p);
    return agreedFinish(run, {
      speed: speedPoints(points.speed, run.msLeft, limitMs, (p.levelFullByS ?? FLOOD_AGREED.levels.normal.fullByS) * 1000),
      bonus: parPoints(points.par, r.moves, p.par, p.par + points.lose),
      measure: "par",
      ...counts,
    });
  }
  const all = Math.max(1, r.playable - r.first);
  const share = (r.held - r.first) / all;
  // Each square counts from when the paint that took it was made; without the round's drafts, none of it is early.
  const lengths = drafts?.map((d) => ({ t: d.t, n: decodeFloodFronts(d.draft).length })) ?? [];
  const early = r.gains.reduce((sum, g) => {
    const t = lengths.find((d) => d.n > g.at)?.t ?? limitMs;
    return sum + (g.squares / all) * Math.max(0, 1 - t / limitMs);
  }, 0);
  const credit = FLOOD_AGREED.share * share * (r.moves ? r.useful / r.moves : 0) + FLOOD_AGREED.early * early;
  // floodRev 5: a move past par costs an unfinished board too, or nearly covering it greedily pays what a good try does.
  const late = usesFloodPlan(p) ? FLOOD_PLAN.unfinishedOver * Math.max(0, r.moves - p.par) : 0;
  return agreedUnfinished(run, { credit: Math.max(0, credit - late), ...counts });
}
