/** Don't Break the Chain for the compare tool: the shots driver's half-played round, left to the clock. Its win is the driver's own solve. */
import { SPEED_DRIVERS } from "../drivers/speed";
import type { Recipes } from "./recipe";

export default {
  "loss-clock": { play: (ctx) => SPEED_DRIVERS["chain"]!.partial!(ctx) },
} satisfies Recipes;
