/** Swallow the Sun's pictures by real play: the deal's 200, and the same run lost each way it can be. */
import { SUN, swallowAt, swallowGameFor, type SwallowState } from "../../../src/lib/arcade/swallow";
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

/** The star itself on screen, being peeled: its light is what the whole scene is lit by. */
const atTheSun = (level: "easy" | "expert") =>
  mid<SwallowState>(
    () => swallowGameFor(level),
    (seed) => swallowProof(seed, level),
    (s) => s.skimming >= 0 && s.plan.bodies[s.skimming]!.kind === SUN && s.full === 1 && Math.abs(swallowAt(s, s.skimming).x - s.x) < s.r + 40 * 256,
  );

export default {
  easy: { level: "easy", play: skimming("easy", 1) },
  expert: { level: "expert", play: atTheSun("expert") },
  win: { audit: kept((seed) => swallowProof(seed)) },
  "loss-clock": { audit: kept((seed) => swallowLost(seed, "clock")) },
  "loss-burned": { audit: kept((seed) => swallowLost(seed, "burned")) },
  "loss-torn": { audit: kept((seed) => swallowLost(seed, "torn")) },
  "loss-faded": { audit: kept((seed) => swallowLost(seed, "faded")) },
} satisfies Recipes;
