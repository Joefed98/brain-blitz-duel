/** PLACEHOLDER while scripts/hoverSkim-deal.ts runs: it overwrites this file. */
import type { Level } from "@/lib/levels/levels";
export const HOVER17_DEALS: Readonly<Record<Level, readonly (readonly [number, number])[]>> = {"easy":[[1545007619,54],[312731134,52],[1253309632,54],[1637560044,56],[1685478858,59],[197816336,50],[779973047,53],[1673074126,51],[2007513570,58],[924694802,52],[1326188934,54],[583749671,52],[1472088180,54],[618207494,60],[1874976748,53],[921954022,51],[1142265170,50],[2079204282,61],[1745589576,54],[1905749204,51]],"normal":[[522088335,55],[1556934849,55]],"hard":[[1903371092,57],[1470940234,60]],"expert":[[508214703,55],[969621885,61]]};
export function hover17Deal(roomSeed: number, level: Level): { seed: number; best: number } {
  const list = HOVER17_DEALS[level];
  const [seed, best] = list[(roomSeed >>> 0) % list.length]!;
  return { seed, best };
}
