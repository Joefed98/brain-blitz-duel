import { GOLDRUSH3_LEVELS } from "../../../src/lib/arcade/goldrush2";
import { standIn } from "../../goldrush3-standin";
import type { Player } from "../lib";

/** Gold Rush: the stand-in digger. A beginner turns back shallow and thinks long, a master goes deep and quickly. */
const HOW = { beginner: { depth: 35, think: 40 }, good: { depth: 60, think: 28 }, master: { depth: 85, think: 16 } } as const;
export const player: Player = (p, strength, level) => {
  const h = HOW[strength];
  return { raw: standIn(p.seed, level, Math.round((GOLDRUSH3_LEVELS[level].rows * h.depth) / 100), h.think).raw };
};
