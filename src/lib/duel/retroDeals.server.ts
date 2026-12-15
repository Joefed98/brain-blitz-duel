// Each generated bank keeps its own seed indexing, including for negative seeds.
import { retroDeal as five } from "./retroFiveDeals.server";
import { retroDeal as three } from "./retroThreeDeals.server";
export { retroSeeds } from "./retroThreeDeals.server";

export function retroDeal(
  game: Parameters<typeof five>[0] | Parameters<typeof three>[0],
  level: Parameters<typeof five>[1],
  seed: number,
): number {
  return game === "breaker" || game === "hover"
    ? five(game, level, seed)
    : three(game, level ?? undefined, seed);
}
