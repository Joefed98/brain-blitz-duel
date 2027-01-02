/** Hanoi's deal and grade on towerRev 3 (agreed/tower.ts), server only. */
import type { Graded } from "../grade";
import { LOGIC_REV_PARTIAL } from "../partialCredit";
import { parPoints, speedPoints } from "../standard/shape";
import { decodeTowerMoves, encodeTowerMoves, replayTower } from "../tower";
import { TOWER_SCATTER_LEVELS } from "../towerScatter";
import { TOWER_SCATTER_EXPERT } from "../towerScatterBank.server";
import { bandCodes, readScatterBankEntry, scatterDownhill, scatterOntoPosts, SCATTER_ORDERS } from "../towerScatter.server";
import { SCATTER_SEARCH_BUDGET, SCATTER_TABLE_MAX, scatterCode, scatterDistance, scatterTable } from "../towerScatterSolve";
import type { TowerPuzzleData } from "../types";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { TOWER_AGREED, TOWER_PACE2_EASY, TOWER_PACE_EASY, TOWER_REV_AGREED, towerOpeningFits, type TowerAgreedLevel } from "./tower";
import { TOWER_EXPERT_OPENINGS } from "./towerExpert.data";
import { towerOpening } from "./towerOpening";
import { TOWER_PACE_BANK } from "./towerPaceBank.server";
import { levelPace2Live, levelPaceLive } from "../levelPace";

/** Starts drawn before the last one is taken as it is (about one start in four, two in three and one in nine fits). */
const DRAWS = 400;

/** Every draw from Math.random, so a room's seeded deal is the same for every player. */
export function dealTowerAgreed(level: TowerAgreedLevel = "normal"): TowerPuzzleData {
  const settings = level === "easy" && levelPace2Live() ? TOWER_PACE2_EASY : level === "easy" && levelPaceLive() ? TOWER_PACE_EASY : TOWER_SCATTER_LEVELS.find((l) => l.level === level)!;
  const { discs } = settings;
  const targetPeg = Math.floor(Math.random() * 4);
  let code: number;
  let route: { from: number; to: number }[];
  let order: readonly number[] = SCATTER_ORDERS[0];
  if (discs <= SCATTER_TABLE_MAX) {
    const codes = bandCodes(settings);
    const table = scatterTable(discs);
    const rule = TOWER_AGREED.openings[level];
    code = codes[Math.floor(Math.random() * codes.length)]!;
    for (let i = 1; i < DRAWS && !towerOpeningFits(towerOpening(code, discs, (c) => table[c]!), rule); i++)
      code = codes[Math.floor(Math.random() * codes.length)]!;
    route = scatterDownhill(code, discs);
  } else {
    // Expert's twelve rings: the entries of the proved bank whose opening fits (scripts/tower-openings.ts).
    const entry = readScatterBankEntry(
      levelPaceLive()
        ? TOWER_PACE_BANK[Math.floor(Math.random() * TOWER_PACE_BANK.length)]!
        : TOWER_SCATTER_EXPERT[TOWER_EXPERT_OPENINGS[Math.floor(Math.random() * TOWER_EXPERT_OPENINGS.length)]!]!,
    );
    code = entry.code;
    route = entry.route;
    order = SCATTER_ORDERS[Math.floor(Math.random() * SCATTER_ORDERS.length)]!;
  }
  const { start, solution } = scatterOntoPosts(code, discs, route, targetPeg, order);
  return {
    type: "tower",
    discs,
    start,
    targetPeg,
    minMoves: route.length,
    timeLimitMs: TOWER_AGREED.timeLimitMs[level],
    depthRev: LOGIC_REV_PARTIAL,
    towerRev: TOWER_REV_AGREED,
    levelFullByS: TOWER_AGREED.fullByS[level],
    stats: { discs, pegs: 4, minMoves: route.length, attempts: 1 },
    solution: encodeTowerMoves(solution),
  };
}

export function gradeTowerAgreed(run: AgreedRun<TowerPuzzleData>): Graded {
  const { puzzle: p, body } = run;
  const r = replayTower(p.start ?? [], p.targetPeg, p.discs, decodeTowerMoves(body));
  // A ring in the hand is on the post it came from: the answer holds completed moves only.
  const left = r.solved ? 0 : scatterDistance(scatterCode(r.pegs, p.targetPeg, p.discs), p.discs, { left: SCATTER_SEARCH_BUDGET });
  const facts = { solved: r.solved, moves: r.moves, minMoves: p.minMoves, discs: p.discs, discsHome: r.correctFromBottom, ...(left === null ? {} : { movesLeft: left }) };
  const counts = { correctCount: r.moves, errors: null, facts };
  if (r.solved) {
    const fullBy = p.levelFullByS ?? TOWER_AGREED.fullByS.normal;
    return agreedFinish(run, {
      speed: speedPoints(TOWER_AGREED.speed, run.msLeft, run.limitMs, fullBy * 1000),
      bonus: parPoints(TOWER_AGREED.moves, r.moves, p.minMoves),
      measure: "par",
      ...counts,
    });
  }
  return agreedUnfinished(run, { credit: (TOWER_AGREED.unfinished * Math.max(0, p.minMoves - (left ?? p.minMoves))) / Math.max(1, p.minMoves), ...counts });
}
