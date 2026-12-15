// Only the seeds are dealt. The check replays every witness in strategy-redesign-proofs.
import visual from "./strategyVisualSeeds.json";
import seeds from "./strategySeeds.json";
export const visualDeals = visual;
export const strategyDeals = seeds;

export function strategySeed(
  game: keyof typeof seeds,
  level: unknown,
  draw: number,
  bankSet: Record<
    keyof typeof seeds,
    Record<"normal" | "easy" | "hard" | "expert", number[]>
  > = seeds,
): number {
  const bank =
    bankSet[game][level === "easy" || level === "hard" || level === "expert" ? level : "normal"];
  return bank[(draw >>> 0) % bank.length]!;
}
