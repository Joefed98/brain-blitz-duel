/**
 * The six Number games by real play: the same taps scripts/shots/number-looks/drivers.ts makes in the harness, here in the
 * running app. An end plays the intro example (its answer is known); a mid-play picture is a real deal at its level, read
 * off the page and worked out here, because the phone never has the answer.
 */
import { balanceGroupScales, balanceSpotCode, type BalanceSharedPuzzle } from "../../../src/lib/duel/balanceShared";
import { balanceHangSet, balanceSets, balanceSharings } from "../../../src/lib/duel/balanceShared.server";
import { decodeCheckoutDarts, encodeCheckoutDarts, searchCheckout } from "../../../src/lib/duel/checkout";
import { kakuroSolvedGrid } from "../../../src/lib/duel/kakuro";
import { kakuroSolutions } from "../../../src/lib/duel/kakuro.server";
import { npPairBoard, pyramidPairsDealt } from "../../../src/lib/duel/pyramidPairs";
import { npPairPerson } from "../../../src/lib/duel/pyramidPairs.server";
import { solveTarget } from "../../../src/lib/duel/target";
import { targetRoundsOf } from "../../../src/lib/duel/targetRounds";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { LOOK_DRIVERS, type LookKind } from "../number-looks/drivers";
import type { Recipe, Recipes } from "./recipe";
import { stageDeal } from "./stageDeal";

type Loose = PuzzleData & Record<string, unknown>;

/** The deal with an answer put back, worked out from what the phone can see. */
function answered(deal: Loose): PuzzleData {
  if (deal.type === "balance") {
    const p = deal as unknown as BalanceSharedPuzzle;
    const solutions = p.groups.map((group, g) => {
      const beams = balanceGroupScales(p, g);
      const sets = beams.map((beam) => balanceSets(beam, group.tray));
      const way = balanceSharings(sets, group.tray.length, Boolean(group.spare), 1)[0]!;
      const codes = group.tray.map(() => -1);
      way.forEach((set, scale) => balanceHangSet(beams[scale]!, group.tray, set)!.forEach((peg, w) => (codes[w] = balanceSpotCode({ scale, peg }))));
      return codes;
    });
    return { ...deal, solutions } as never;
  }
  if (deal.type === "checkout") return { ...deal, routes: deal.stages.map((s) => encodeCheckoutDarts(searchCheckout(s).route!)) } as never;
  if (deal.type === "kakuro") return { ...deal, solution: kakuroSolutions(deal, 50_000)!.find((v) => kakuroSolvedGrid(deal, v)) } as never;
  if (deal.type === "target") {
    const routes = targetRoundsOf(deal).map((r) => solveTarget([...r.tiles], r.target)!);
    return { ...deal, solution: routes[0], solutions: routes } as never;
  }
  if (deal.type === "numpyramid" && pyramidPairsDealt(deal)) {
    const solutions = deal.pyramids.map((b) => [...b.givens]);
    deal.pairs.forEach((_, pair) => {
      const board = npPairBoard(deal, pair);
      const found = new Map(npPairPerson(board).steps.map((s) => [s.slot, s.value]));
      for (const side of [0, 1] as const)
        solutions[pair * 2 + side]!.forEach((g, cell) => {
          if (g == null) solutions[pair * 2 + side]![cell] = found.get(board.slot(side, cell)) ?? null;
        });
    });
    return { ...deal, solutions } as never;
  }
  return deal;
}

export function numberRecipes(id: string): Recipes {
  const play = (kind: LookKind): Recipe["play"] => async ({ page, puzzle }) => {
    const deal = (puzzle ?? answered(await stageDeal<Loose>(page, "[data-number-look]"))) as PuzzleData;
    await LOOK_DRIVERS[id]!(page, deal, kind);
  };
  return {
    easy: { level: "easy", play: play("mid") },
    expert: { level: "expert", play: play("mid") },
    win: { play: play("win") },
    "loss-clock": { play: play("loss") },
  };
}
