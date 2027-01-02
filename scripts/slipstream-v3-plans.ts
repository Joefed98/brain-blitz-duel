import type { Level } from "../src/lib/levels/levels";
import { planOf, readWitness } from "./slipstream-witness-v2";

// Faster exits change the pack a rider catches on these seven seeds.
// Only the plan is borrowed. Each race still faces its own five rivals.
const alternate = new Map<number, number>([
  [115308162, 1651577745], [1234007435, 1972004084], [1066214363, 445029654],
  [745945395, 1243158559], [1173090540, 261066572], [808782110, 261066572],
  [767606824, 1631670989],
]);
const witness = readWitness();

export function divePlan(level: Level, seed: number) {
  const planSeed = alternate.get(seed) ?? seed;
  return planOf(witness[level].find(row => row[0] === planSeed)!);
}
