/** Swallow the Sun's pictures by real play: the deal's 200, and the same run lost each way it can be. */
import { swallowGameFor, type SwallowState } from "../../../src/lib/arcade/swallow";
import { swallowLost, swallowProof } from "../../space-runs";
import { kept, mid } from "./play";
import type { Recipes } from "./recipe";

/** The mockup's moment: a bigger world being peeled. */
const skimming = (level: "easy" | "expert", skims: number) =>
  mid<SwallowState>(
    () => swallowGameFor(level),
    (seed) => swallowProof(seed, level),
    (s) => s.skims >= skims && s.skimming >= 0 && s.r > 26 * 256,
  );

export default {
  easy: { level: "easy", play: skimming("easy", 1) },
  expert: { level: "expert", play: skimming("expert", 2) },
  win: { audit: kept((seed) => swallowProof(seed)) },
  "loss-clock": { audit: kept((seed) => swallowLost(seed, "clock")) },
  "loss-burned": { audit: kept((seed) => swallowLost(seed, "burned")) },
  "loss-torn": { audit: kept((seed) => swallowLost(seed, "torn")) },
  "loss-faded": { audit: kept((seed) => swallowLost(seed, "faded")) },
} satisfies Recipes;
