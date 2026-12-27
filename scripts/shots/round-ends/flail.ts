/** Flail's pictures by real play: the deal's 200, the same run flown into the ships, and one that only dodges to the buzzer. */
import { flailGameFor, FLAIL_LEVELS, type FlailState } from "../../../src/lib/arcade/flail";
import { flailCrash, flailProof, flailWaited } from "../../space-runs";
import { kept, mid } from "./play";
import type { Recipes } from "./recipe";

/** The mockup's moment: a burning ball in a busy wave, ships just wrecked. */
const swinging = (level: "easy" | "expert", wave: number) =>
  mid<FlailState>(
    () => flailGameFor(level),
    (seed) => flailProof(seed, level),
    (s) => s.wave >= wave && s.combo >= 2 && s.enemies.length >= 5 && s.speed >= FLAIL_LEVELS[level].hot,
  );

export default {
  easy: { level: "easy", play: swinging("easy", 3) },
  expert: { level: "expert", play: swinging("expert", 4) },
  win: { audit: kept((seed) => flailProof(seed)) },
  "loss-clock": { audit: kept((seed) => flailWaited(seed)) },
  "loss-shields": { audit: kept((seed) => flailCrash(seed)) },
} satisfies Recipes;
