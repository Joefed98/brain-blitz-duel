/** Flail's pictures by real play (flailRev 3): the deal's 200, the same run flown into the ships, and one that only dodges to the buzzer. */
import { BALL_CHAIN, flailThrowGameFor, type FlailThrowState } from "../../../src/lib/arcade/flailThrow";
import { flailThrowProof } from "../../flail-throw-deal";
import { flailCrash, flailWaited } from "../../space-runs";
import { kept, mid } from "./play";
import type { Recipes } from "./recipe";

/** The mockup's moment: a full-speed ball on its way through a line of ships. */
const cutting = (level: "easy" | "expert", wave: number) =>
  mid<FlailThrowState>(
    () => flailThrowGameFor(level),
    (seed) => flailThrowProof(seed, level),
    (s) => s.wave >= wave && s.mode !== BALL_CHAIN && s.cut >= 3 && s.hot === 1 && s.enemies.length >= 4,
  );

export default {
  easy: { level: "easy", play: cutting("easy", 3) },
  expert: { level: "expert", play: cutting("expert", 3) },
  win: { audit: kept((seed) => flailThrowProof(seed)) },
  "loss-clock": { audit: kept((seed) => flailWaited(seed)) },
  "loss-shields": { audit: kept((seed) => flailCrash(seed)) },
} satisfies Recipes;
