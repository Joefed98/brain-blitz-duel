/** Pull! for the compare tool: real deals a few seconds in, and half the near-perfect run for a round lost on the clock. */
import { ENGINE_DRIVERS } from "../drivers/engine";
import type { Recipes } from "./recipe";

const underWay = async ({ wait }: { wait: (ms: number) => Promise<void> }) => wait(2_500);

export default {
  easy: { level: "easy", play: underWay },
  expert: { level: "expert", play: underWay },
  "loss-clock": { audit: (puzzle) => ENGINE_DRIVERS.clayshoot.audit!(puzzle, "mid") },
} satisfies Recipes;
