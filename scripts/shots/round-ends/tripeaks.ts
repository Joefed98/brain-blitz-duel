/** Summit's ends by real play: the deal's own clearing line, that line left at its first peak, and the stock drawn out from there with nothing to play. */
import { readFileSync } from "node:fs";
import { summitApply, summitDeal, summitInit, summitLevelOf, TP_INPUT_TAP, TP_REV_DEALT, TP_STOCK_PILE, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { summitChoice, summitLineAct, summitRandom, SUMMIT_PLAYERS } from "../../cards/summitParkBots";
import type { FullPuzzle } from "../driver";
import { CARD_DRIVERS } from "../drivers/cards";
import { dealOf, midPlay, played, type CardAct } from "./cardsPlay";
import type { Recipe, Recipes } from "./recipe";

const lineOf = (puzzle: FullPuzzle | null): CardAct[] => {
  const { seed, level } = dealOf(puzzle);
  const name = summitLevelOf(level);
  const lines = JSON.parse(readFileSync(new URL("../../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<string, { line: string }[]>;
  return lines[name]![summitDeal(name, seed).index]!.line.split(",").map(Number).map(summitLineAct);
};
const start = (puzzle: FullPuzzle | null): TpState => {
  const { seed, level } = dealOf(puzzle);
  const deal = summitDeal(summitLevelOf(level), seed);
  return summitInit(summitLevelOf(level), deal.dealSeed, deal.par, deal.index, TP_REV_DEALT);
};

/** The line up to and with the play that takes the first peak's top card. */
const firstPeak = (puzzle: FullPuzzle | null): { acts: CardAct[]; state: TpState } => {
  let state = start(puzzle);
  const acts: CardAct[] = [];
  for (const act of lineOf(puzzle)) {
    if (state.peaks > 0) break;
    state = summitApply(state, act.k, act.a)!;
    acts.push(act);
  }
  return { acts, state };
};

/** One peak down, then the stock drawn away: the run stops as soon as nothing is left to do. */
const stuck: Recipe["audit"] = (puzzle) => {
  const { acts, state: from } = firstPeak(puzzle);
  let state = from;
  while (!state.ended && acts.length < 90) {
    const act = state.stockPos < state.stock.length ? { k: TP_INPUT_TAP, a: TP_STOCK_PILE } : summitChoice(state, SUMMIT_PLAYERS.average, summitRandom(3));
    const next = act && summitApply(state, act.k, act.a);
    if (!act || !next) break;
    acts.push(act);
    state = next;
  }
  return played(acts, 40);
};

export default {
  easy: midPlay("easy", CARD_DRIVERS.tripeaks!),
  expert: midPlay("expert", CARD_DRIVERS.tripeaks!),
  win: { audit: (puzzle) => played(lineOf(puzzle), 40) },
  "loss-clock": { audit: (puzzle) => played(firstPeak(puzzle).acts, 40) },
  "loss-stuck": { audit: stuck },
} satisfies Recipes;
